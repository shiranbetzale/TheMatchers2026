import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('./session', () => ({
  getSessionUser: jest.fn(async () => null),
}));

import {getSessionUser} from './session';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
  clearCandidateWizardDraft,
} from './wizardDraft';

const ACCOUNT = {id: 'account-1', phone: '0500000010'};

beforeEach(async () => {
  await AsyncStorage.clear();
  getSessionUser.mockResolvedValue(null);
});

describe('wizardDraft', () => {
  test('returns null when no account is signed in', async () => {
    await expect(loadCandidateWizardDraft()).resolves.toBeNull();
  });

  test('saves and loads the draft of the signed-in account', async () => {
    getSessionUser.mockResolvedValue(ACCOUNT);

    await saveCandidateWizardDraft({fullName: 'מועמד'});

    await expect(loadCandidateWizardDraft()).resolves.toEqual({fullName: 'מועמד'});
  });

  test('a save replaces the previous draft, so no field of an earlier candidate remains', async () => {
    getSessionUser.mockResolvedValue(ACCOUNT);

    await saveCandidateWizardDraft({fullName: 'ראשון', age: '25'});
    await saveCandidateWizardDraft({fullName: 'שני'});

    await expect(loadCandidateWizardDraft()).resolves.toEqual({fullName: 'שני'});
  });

  test('accounts that share a phone number keep separate drafts', async () => {
    getSessionUser.mockResolvedValue({id: 'account-1', phone: '0500000011'});
    await saveCandidateWizardDraft({fullName: 'של חשבון ראשון'});

    getSessionUser.mockResolvedValue({id: 'account-2', phone: '0500000011'});

    await expect(loadCandidateWizardDraft()).resolves.toBeNull();
  });

  test('clearCandidateWizardDraft removes the stored draft', async () => {
    getSessionUser.mockResolvedValue(ACCOUNT);
    await saveCandidateWizardDraft({fullName: 'למחיקה'});

    await clearCandidateWizardDraft();

    await expect(loadCandidateWizardDraft()).resolves.toBeNull();
  });

  test('returns null for malformed stored JSON', async () => {
    getSessionUser.mockResolvedValue(ACCOUNT);
    await AsyncStorage.setItem('candidateWizardDraft:account-1', 'not-json');

    await expect(loadCandidateWizardDraft()).resolves.toBeNull();
  });
});
