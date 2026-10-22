import {FirebaseAuthTypes} from '@react-native-firebase/auth';
import api, {setApiAuthToken} from '../api';
import {AUTH_REQUEST_TIMEOUT_MS, isE2ECandidate, isStoreReviewCandidate} from './constants';
import {createE2ECandidateResponse} from './candidateE2E';
import {verifyCandidateFallbackCode} from './candidateCodeEndpoints';
import {CandidateVerifyResponse} from './types';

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

  if (isE2ECandidate(phone, matchmakerPhone)) {
    const response = createE2ECandidateResponse(phone, matchmakerPhone);
    await setApiAuthToken(response.token);
    return response;
  }

  if (isStoreReviewCandidate(phone, matchmakerPhone)) {
    return verifyCandidateFallbackCode({
      phone,
      matchmakerPhone,
      code,
    });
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
