import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import firebase from '@react-native-firebase/app';
import {Platform} from 'react-native';
import api from '../api';
import {toFirebasePhoneNumber} from '../auth.helpers';
import {
  AUTH_REQUEST_TIMEOUT_MS,
  E2E_CANDIDATE_CODE,
  STORE_REVIEW_CANDIDATE_CODE,
  isE2ECandidate,
  isStoreReviewCandidate,
} from './constants';

let lastCandidateSmsPhone = '';

const assertFirebasePhoneAuthConfigured = () => {
  const appOptions = firebase.app().options as {clientId?: string};

  if (Platform.OS === 'ios' && !appOptions.clientId) {
    const error = new Error('Firebase phone auth setup is missing');
    (error as Error & {code?: string}).code = 'auth/app-not-authorized';
    throw error;
  }
};

export const sendCandidateCode = async (
  phone: string,
  matchmakerPhone: string,
  forceResend = false,
): Promise<FirebaseAuthTypes.ConfirmationResult> => {
  if (isE2ECandidate(phone, matchmakerPhone)) {
    return {
      confirm: async (code: string) => {
        if (code !== E2E_CANDIDATE_CODE) {
          const error = new Error('Invalid E2E verification code');
          (error as Error & {code?: string}).code =
            'auth/invalid-verification-code';
          throw error;
        }

        return {
          user: {
            getIdToken: async () => 'e2e-firebase-id-token',
          },
        } as FirebaseAuthTypes.UserCredential;
      },
      verificationId: 'e2e-verification-id',
    } as FirebaseAuthTypes.ConfirmationResult;
  }

  if (isStoreReviewCandidate(phone, matchmakerPhone)) {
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

    return {
      confirm: async (code: string) => {
        if (code !== STORE_REVIEW_CANDIDATE_CODE) {
          const error = new Error('Invalid store review verification code');
          (error as Error & {code?: string}).code =
            'auth/invalid-verification-code';
          throw error;
        }

        return {
          user: {
            getIdToken: async () => 'store-review-firebase-id-token',
          },
        } as FirebaseAuthTypes.UserCredential;
      },
      verificationId: 'store-review-verification-id',
    } as FirebaseAuthTypes.ConfirmationResult;
  }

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

  if (__DEV__) {
    console.log('Sending Firebase SMS to:', firebasePhone, {
      forceResend: shouldForceResend,
    });
  }

  try {
    const confirmation = await auth().signInWithPhoneNumber(
      firebasePhone,
      shouldForceResend,
    );
    lastCandidateSmsPhone = firebasePhone;
    return confirmation;
  } catch (error: any) {
    if (__DEV__) {
      console.log('Firebase SMS error:', {
        code: error?.code,
        message: error?.message,
        nativeErrorMessage: error?.nativeErrorMessage,
      });
    }

    throw error;
  }
};
