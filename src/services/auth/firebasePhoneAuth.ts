import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import firebase from '@react-native-firebase/app';
import {Platform} from 'react-native';
import api from '../api';
import {toFirebasePhoneNumber} from '../auth.helpers';
import {AUTH_REQUEST_TIMEOUT_MS} from './constants';

let lastCandidateSmsPhone = '';

// Logs the real Firebase error in every build (including Release-QA), so simulator
// failures are diagnosable. Phone numbers and long token-like strings are redacted.
const sanitizeLogText = (value: unknown) =>
  String(value ?? '')
    .replace(/\+?\d[\d\s-]{5,}\d/g, '[redacted-number]')
    .replace(/[A-Za-z0-9_\-.]{40,}/g, '[redacted-token]')
    .slice(0, 300);

const logFirebasePhoneError = (error: unknown) => {
  const errorObject = error as {
    code?: unknown;
    nativeErrorCode?: unknown;
    message?: unknown;
    nativeErrorMessage?: unknown;
  };

  console.warn('[PhoneAuth] signInWithPhoneNumber failed', {
    code: sanitizeLogText(errorObject?.code),
    nativeErrorCode: sanitizeLogText(errorObject?.nativeErrorCode),
    message: sanitizeLogText(errorObject?.message),
    nativeErrorMessage: sanitizeLogText(errorObject?.nativeErrorMessage),
  });
};

const assertFirebasePhoneAuthConfigured = () => {
  const appOptions = firebase.app().options as {clientId?: string};

  if (Platform.OS === 'ios' && !appOptions.clientId) {
    const error = new Error('Firebase phone auth setup is missing');
    (error as Error & {code?: string}).code = 'auth/app-not-authorized';
    throw error;
  }
};

// Sends the SMS through Firebase. App verification (reCAPTCHA / APNs) is always
// left on; test phone numbers configured in the Firebase console (QA) return a
// confirmation without an SMS, so no code is hardcoded in the app.
export const sendCandidateCode = async (
  phone: string,
  matchmakerPhone: string,
  forceResend = false,
): Promise<FirebaseAuthTypes.ConfirmationResult> => {
  await api.post(
    '/auth/candidate/send-code',
    {
      phone,
      matchmakerPhone,
    },
    {
      skipAuthToken: true,
      timeout: AUTH_REQUEST_TIMEOUT_MS,
    },
  );

  assertFirebasePhoneAuthConfigured();

  const firebasePhone = toFirebasePhoneNumber(phone);
  const shouldForceResend = forceResend || lastCandidateSmsPhone === firebasePhone;

  try {
    const confirmation = await auth().signInWithPhoneNumber(
      firebasePhone,
      shouldForceResend,
    );
    lastCandidateSmsPhone = firebasePhone;
    return confirmation;
  } catch (error: any) {
    logFirebasePhoneError(error);
    throw error;
  }
};
