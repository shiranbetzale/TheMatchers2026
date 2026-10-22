import {CandidateVerifyResponse} from './types';

export const createE2ECandidateResponse = (
  phone: string,
  matchmakerPhone: string,
): CandidateVerifyResponse => ({
  user: {
    id: 'e2e-candidate',
    phone,
    role: 'user',
    matchmakerPhone,
  },
  token: 'e2e-candidate-debug-token',
  nextScreen: 'Wizard',
});
