import * as authModule from './index';
import api from '../api';
import {saveSession} from '../session';

import {sendCandidateCode} from './firebasePhoneAuth';
import {verifyCandidateCode} from './candidateVerify';

jest.mock('../session', () => ({saveSession: jest.fn()}));

const mockSignInWithPhoneNumber = jest.fn();

jest.mock('@react-native-firebase/auth', () => ({
  __esModule: true,
  default: () => ({signInWithPhoneNumber: mockSignInWithPhoneNumber}),
}));

jest.mock('@react-native-firebase/app', () => ({
  __esModule: true,
  default: {app: () => ({options: {clientId: 'test-client-id'}})},
}));

jest.mock('../api', () => {
  const post = jest.fn();
  return {
    __esModule: true,
    default: {post},
  };
});

const CANDIDATE_PHONE = '0500000010';
const MATCHMAKER_PHONE = '0500000001';
// Former client-side bypass numbers: they must go through Firebase like any other.
const LEGACY_E2E_PHONE = '0500000002';
const LEGACY_STORE_REVIEW_PHONE = '0500000099';

const mockedPost = api.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockedPost.mockResolvedValue({data: {ok: true}});
});

describe('candidate auth service', () => {
  it('no longer exports the matchmaker-code fallback or E2E helpers', () => {
    expect(authModule).not.toHaveProperty('verifyCandidateFallbackCode');
    expect(authModule).not.toHaveProperty('E2E_CANDIDATE_CODE');
    expect(authModule).not.toHaveProperty('STORE_REVIEW_CANDIDATE_CODE');
  });

  describe('sendCandidateCode', () => {
    it('validates the matchmaker, then sends the SMS through Firebase', async () => {
      const confirmation = {verificationId: 'real-id', confirm: jest.fn()};
      mockSignInWithPhoneNumber.mockResolvedValueOnce(confirmation);

      const result = await sendCandidateCode(CANDIDATE_PHONE, MATCHMAKER_PHONE);

      expect(mockedPost).toHaveBeenCalledWith(
        '/auth/candidate/send-code',
        {phone: CANDIDATE_PHONE, matchmakerPhone: MATCHMAKER_PHONE},
        expect.objectContaining({skipAuthToken: true}),
      );
      expect(mockSignInWithPhoneNumber).toHaveBeenCalledWith(
        '+972500000010',
        false,
      );
      expect(result).toBe(confirmation);
    });

    it.each([LEGACY_E2E_PHONE, LEGACY_STORE_REVIEW_PHONE])(
      'does not return a fake confirmation for %s when Firebase rejects',
      async phone => {
        const firebaseError = Object.assign(new Error('[auth/too-many-requests]'), {
          code: 'auth/too-many-requests',
        });
        mockSignInWithPhoneNumber.mockRejectedValueOnce(firebaseError);

        await expect(sendCandidateCode(phone, MATCHMAKER_PHONE)).rejects.toBe(
          firebaseError,
        );
        expect(mockSignInWithPhoneNumber).toHaveBeenCalledTimes(1);
      },
    );

    it('does not reach Firebase when the backend precheck fails', async () => {
      mockedPost.mockRejectedValueOnce(
        Object.assign(new Error('Request failed'), {response: {status: 404}}),
      );

      await expect(sendCandidateCode(CANDIDATE_PHONE, MATCHMAKER_PHONE)).rejects.toBeTruthy();
      expect(mockSignInWithPhoneNumber).not.toHaveBeenCalled();
    });

    it('logs the Firebase failure without the phone number', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      mockSignInWithPhoneNumber.mockRejectedValueOnce(
        Object.assign(new Error('Invalid phone +972500000010'), {
          code: 'auth/invalid-phone-number',
        }),
      );

      await expect(sendCandidateCode(CANDIDATE_PHONE, MATCHMAKER_PHONE)).rejects.toBeTruthy();

      const logged = JSON.stringify(warnSpy.mock.calls);
      expect(logged).toContain('auth/invalid-phone-number');
      expect(logged).not.toMatch(/972500000010|0500000010/);
      warnSpy.mockRestore();
    });
  });

  describe('verifyCandidateCode', () => {
    it('never accepts a code that Firebase did not confirm', async () => {
      const confirmation = {
        confirm: jest.fn().mockRejectedValueOnce(
          Object.assign(new Error('bad code'), {code: 'auth/invalid-verification-code'}),
        ),
      };

      await expect(
        verifyCandidateCode({
          confirmation: confirmation as never,
          phone: CANDIDATE_PHONE,
          matchmakerPhone: MATCHMAKER_PHONE,
          code: MATCHMAKER_PHONE,
        }),
      ).rejects.toThrow('bad code');
      expect(mockedPost).not.toHaveBeenCalled();
    });

    it('exchanges the Firebase ID token with the verify-firebase endpoint', async () => {
      const confirmation = {
        confirm: jest.fn().mockResolvedValueOnce({
          user: {getIdToken: jest.fn().mockResolvedValueOnce('id-token')},
        }),
      };
      mockedPost.mockResolvedValueOnce({
        data: {token: 'session', user: {id: 'u1', role: 'user', phone: CANDIDATE_PHONE}, nextScreen: 'ChildrenScreen'},
      });

      const result = await verifyCandidateCode({
        confirmation: confirmation as never,
        phone: CANDIDATE_PHONE,
        matchmakerPhone: MATCHMAKER_PHONE,
        code: '654321',
      });

      expect(mockedPost).toHaveBeenCalledWith(
        '/auth/candidate/verify-firebase',
        {
          phone: CANDIDATE_PHONE,
          matchmakerPhone: MATCHMAKER_PHONE,
          firebaseIdToken: 'id-token',
        },
        expect.any(Object),
      );
      expect(saveSession).toHaveBeenCalledTimes(1);
      expect(saveSession).toHaveBeenCalledWith({token: 'session', user: result.user});
      expect(result.nextScreen).toBe('ChildrenScreen');
    });
  });
});

it('no longer exports the removed voice verification call', () => {
  expect((authModule as Record<string, unknown>).verifyCandidateVoiceCode).toBeUndefined();
});

it('saves the server-issued expiry with the candidate session', async () => {
  const user = {id: 'u1', role: 'user', phone: CANDIDATE_PHONE, matchmakerPhone: MATCHMAKER_PHONE};
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  mockedPost.mockResolvedValueOnce({
    data: {token: 'verified', user, expiresAt, nextScreen: 'ChildrenScreen'},
  });
  const confirmation = {
    confirm: jest.fn(async () => ({user: {getIdToken: jest.fn(async () => 'firebase-id')}})),
  };
  await authModule.verifyCandidateCode({
    confirmation: confirmation as never,
    phone: CANDIDATE_PHONE,
    matchmakerPhone: MATCHMAKER_PHONE,
    code: '123456',
  });
  expect(mockedPost).toHaveBeenCalledWith('/auth/candidate/verify-firebase', expect.anything(),
    expect.objectContaining({skipAuthToken: true}));
  expect(saveSession).toHaveBeenCalledWith({token: 'verified', user, expiresAt});
});

it('propagates a password login persistence failure without a second write', async () => {
  const user = {_id: 'u2', role: 'matchmaker', phone: MATCHMAKER_PHONE};
  mockedPost.mockResolvedValueOnce({data: {token: 'password-session', user}});
  (saveSession as jest.Mock).mockRejectedValueOnce(new Error('locked'));
  await expect(authModule.loginWithPassword(MATCHMAKER_PHONE, 'test')).rejects.toThrow('locked');
  expect(saveSession).toHaveBeenCalledTimes(1);
  expect(saveSession).toHaveBeenCalledWith({token: 'password-session', user});
});
