import {FirebaseAuthTypes} from '@react-native-firebase/auth';
import api from '../api';
import {AUTH_REQUEST_TIMEOUT_MS} from './constants';
import {CandidateCodeArgs, CandidateVerifyResponse} from './types';
import {saveSession} from '../session';

const VERIFY_PATH = '/auth/candidate/verify-firebase';

const finishVerification = async (
  body: Omit<CandidateCodeArgs, 'code'> & {firebaseIdToken: string},
) => {
  const {data} = await api.post<CandidateVerifyResponse>(VERIFY_PATH, body, {
    skipAuthToken: true,
    timeout: AUTH_REQUEST_TIMEOUT_MS,
  });

  if (data.user?.role !== 'user') {
    throw new Error('invalid_candidate_session');
  }
  await saveSession({
    token: data.token,
    user: data.user,
    expiresAt: data.expiresAt,
    revocationCredential: data.revocationCredential,
  });
  return data;
};

// Confirms the SMS code with Firebase, then exchanges the Firebase ID token
// for a backend session. The backend checks that the token's phone matches.
export const verifyCandidateCode = async ({
  confirmation,
  phone,
  matchmakerPhone,
  code,
}: {
  confirmation: FirebaseAuthTypes.ConfirmationResult;
  phone: string;
  matchmakerPhone: string;
  code: string;
}): Promise<CandidateVerifyResponse> => {
  const credential = await confirmation.confirm(code);

  if (!credential?.user) {
    const error = new Error('Firebase phone verification failed');
    (error as Error & {code?: string}).code = 'auth/invalid-verification-code';
    throw error;
  }

  const firebaseIdToken = await credential.user.getIdToken(true);
  return finishVerification({
    phone,
    matchmakerPhone,
    firebaseIdToken,
  });
};
