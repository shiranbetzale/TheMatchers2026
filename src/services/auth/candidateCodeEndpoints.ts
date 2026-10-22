import api, {setApiAuthToken} from '../api';
import {AUTH_REQUEST_TIMEOUT_MS, E2E_CANDIDATE_CODE, isE2ECandidate} from './constants';
import {createE2ECandidateResponse} from './candidateE2E';
import {CandidateCodeArgs, CandidateVerifyResponse} from './types';

const verifyCandidateCodeAgainstEndpoint = async (
  endpoint: string,
  {phone, matchmakerPhone, code}: CandidateCodeArgs,
): Promise<CandidateVerifyResponse> => {
  if (isE2ECandidate(phone, matchmakerPhone)) {
    if (code !== E2E_CANDIDATE_CODE) {
      const error = new Error('invalid candidate code') as Error & {
        response?: {status: number};
      };
      error.response = {status: 401};
      throw error;
    }

    const result = createE2ECandidateResponse(phone, matchmakerPhone);
    await setApiAuthToken(result.token);
    return result;
  }

  const response = await api.post<CandidateVerifyResponse>(
    endpoint,
    {
      phone,
      matchmakerPhone,
      code,
    },
    {
      skipAuthToken: true,
      timeout: AUTH_REQUEST_TIMEOUT_MS,
    },
  );

  await setApiAuthToken(response.data.token);

  return response.data;
};

export const verifyCandidateFallbackCode = (args: CandidateCodeArgs) =>
  verifyCandidateCodeAgainstEndpoint('/auth/candidate/verify-code', args);

export const sendCandidateVoiceCode = async (
  phone: string,
  matchmakerPhone: string,
) => {
  if (isE2ECandidate(phone, matchmakerPhone)) {
    return;
  }

  await api.post(
    '/auth/candidate/send-voice-code',
    {phone, matchmakerPhone},
    {
      skipAuthToken: true,
      timeout: AUTH_REQUEST_TIMEOUT_MS,
    },
  );
};

export const verifyCandidateVoiceCode = (args: CandidateCodeArgs) =>
  verifyCandidateCodeAgainstEndpoint('/auth/candidate/verify-voice-code', args);
