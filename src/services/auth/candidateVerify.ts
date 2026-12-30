import {FirebaseAuthTypes} from '@react-native-firebase/auth';
import api, {setApiAuthToken} from '../api';
import {AUTH_REQUEST_TIMEOUT_MS} from './constants';
import {CandidateVerifyResponse} from './types';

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
  const response = await api.post<CandidateVerifyResponse>(
    '/auth/candidate/verify-firebase',
    {
      phone,
      matchmakerPhone,
      firebaseIdToken,
    },
    {
      skipAuthToken: true,
      timeout: AUTH_REQUEST_TIMEOUT_MS,
    },
  );

  await setApiAuthToken(response.data.token);

  return response.data;
};
