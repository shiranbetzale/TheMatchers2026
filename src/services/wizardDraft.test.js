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

beforeEach(async () => {
  await AsyncStorage.clear();
  getSessionUser.mockResolvedValue(null);
});

describe('wizardDraft', () => {
  test('returns null when there is no phone to key the draft by', async () => {
    await expect(loadCandidateWizardDraft()).resolves.toBeNull();
  });

  test('saves and loads a draft for an explicit phone number', async () => {
    await saveCandidateWizardDraft({fullName: 'מועמד'}, '0500000010');

    await expect(loadCandidateWizardDraft('050-000-0010')).resolves.toMatchObject({
      fullName: 'מועמד',
    });
  });

  test('merges subsequent saves instead of overwriting the whole draft', async () => {
    await saveCandidateWizardDraft({fullName: 'מועמד'}, '0500000011');
    await saveCandidateWizardDraft({age: '25'}, '0500000011');

    await expect(loadCandidateWizardDraft('0500000011')).resolves.toMatchObject({
      fullName: 'מועמד',
      age: '25',
    });
  });

  test('falls back to the logged-in session user\'s phone when none is given', async () => {
    getSessionUser.mockResolvedValue({phone: '0500000012'});

    await saveCandidateWizardDraft({fullName: 'מהסשן'});

    await expect(loadCandidateWizardDraft('0500000012')).resolves.toMatchObject({
      fullName: 'מהסשן',
    });
  });

  test('clearCandidateWizardDraft removes the stored draft', async () => {
    await saveCandidateWizardDraft({fullName: 'למחיקה'}, '0500000013');
    await clearCandidateWizardDraft('0500000013');

    await expect(loadCandidateWizardDraft('0500000013')).resolves.toBeNull();
  });

  test('returns null for malformed stored JSON', async () => {
    await AsyncStorage.setItem('candidateWizardDraft:0500000014', 'not-json');

    await expect(loadCandidateWizardDraft('0500000014')).resolves.toBeNull();
  });
});
