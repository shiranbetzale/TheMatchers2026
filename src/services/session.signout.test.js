// The server calls made after a sign-out are answered locally here, so no
// test reaches the network or logs after it has finished.
jest.mock('./api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(async () => ({data: {ok: true}})),
    delete: jest.fn(async () => ({data: {ok: true}})),
    get: jest.fn(async () => ({data: {}})),
  },
  enableGlobalApiLoader: jest.fn(),
  setApiAuthToken: jest.fn(async () => undefined),
  warmBackend: jest.fn(async () => undefined),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

import {clearSession, endSession, getSessionRole, saveSession, subscribeSessionChanges} from './session';
import {resetSessionCache} from './sessionStore';
import {
  clearCandidateWizardDraft,
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from './wizardDraft';
import {resetDraftKeyCache} from './draftCrypto';

// Regression coverage for sign-out when a secure deletion or a draft cleanup
// fails. The user must always be signed out, listeners must always be told,
// and leftover drafts must never be readable by another account.

const SESSION_SERVICE = 'thematchers.qa.session';
const NOW = 1_700_000_000_000;
const ACCOUNT_A = 'candidate-0501234567';
const ACCOUNT_B = 'candidate-0509999999';
const DRAFT = {fullName: 'שרה כהן', importantInfo: 'Leftover-secret-note'};

const realReset = Keychain.resetGenericPassword.getMockImplementation();
const realRemoveMany = AsyncStorage.removeMany;

const draftKeys = async () =>
  (await AsyncStorage.getAllKeys()).filter(key => key.startsWith('secureDraft:'));

const allStoredText = async () =>
  JSON.stringify(await AsyncStorage.getMany(await AsyncStorage.getAllKeys()));

const signIn = async userId => {
  resetSessionCache();
  await saveSession({token: 'test-token', user: {role: 'user', id: userId, phone: userId.replace('candidate-', '')}});
};

beforeEach(async () => {
  // Failed removals are expected here; the warning is asserted by behavior, not output.
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  Keychain.__reset();
  resetSessionCache();
  resetDraftKeyCache();
  await AsyncStorage.clear();
});

afterEach(() => {
  Keychain.resetGenericPassword.mockReset();
  Keychain.resetGenericPassword.mockImplementation(realReset);
  AsyncStorage.removeMany = realRemoveMany;
  jest.restoreAllMocks();
});

describe('sign-out when the secure entry cannot be deleted', () => {
  test('the user is signed out in memory, and listeners are notified', async () => {
    await signIn(ACCOUNT_A);
    const listener = jest.fn();
    subscribeSessionChanges(listener);
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('denied'));

    const result = await clearSession();

    expect(result.credentialsRemoved).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(await getSessionRole()).toBeNull();
  });

  test('the deletion is retried at the next start, and the session stays gone', async () => {
    await signIn(ACCOUNT_A);
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('denied'));
    await clearSession();

    resetSessionCache();

    expect(await getSessionRole()).toBeNull();
    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
  });

  test('a legacy plaintext session is not migrated back after a failed sign-out', async () => {
    await signIn(ACCOUNT_A);
    await AsyncStorage.setItem('authToken', 'legacy-token');
    await AsyncStorage.setItem('sessionExpiresAt', String(NOW + 1000));
    await AsyncStorage.setItem('sessionRole', 'user');
    await AsyncStorage.setItem('sessionUserId', ACCOUNT_A);
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('denied'));
    await clearSession();

    resetSessionCache();

    expect(await getSessionRole()).toBeNull();
    expect(await allStoredText()).not.toContain('legacy-token');
  });

  test('a failed sign-out still reports what was not removed', async () => {
    await signIn(ACCOUNT_A);
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('denied'));

    await expect(clearSession()).resolves.toEqual({
      credentialsRemoved: false,
      draftsRemoved: true,
    });
  });
});

describe('sign-out when draft cleanup fails', () => {
  test('a failing draft cleanup does not stop the sign-out or the notification', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    const listener = jest.fn();
    subscribeSessionChanges(listener);
    jest.spyOn(AsyncStorage, 'getAllKeys').mockRejectedValueOnce(new Error('disk'));

    const result = await clearSession();

    expect(result.credentialsRemoved).toBe(true);
    expect(result.draftsRemoved).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(await getSessionRole()).toBeNull();
    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
  });

  test('a removal that fails midway does not stop the sign-out', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    // The first removeMany is the legacy keys; the second clears the drafts.
    AsyncStorage.removeMany = jest
      .fn()
      .mockImplementationOnce(realRemoveMany)
      .mockRejectedValueOnce(new Error('disk'));

    await expect(clearSession()).resolves.toMatchObject({
      credentialsRemoved: true,
      draftsRemoved: false,
    });
    expect(await getSessionRole()).toBeNull();
  });

  test('a draft left behind is unreadable by the same account until the cleanup succeeds', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    AsyncStorage.removeMany = jest
      .fn()
      .mockImplementationOnce(realRemoveMany)
      .mockRejectedValueOnce(new Error('disk'));
    await clearSession();

    // The same account signs in again, while the cleanup is still failing.
    AsyncStorage.removeMany = jest.fn().mockRejectedValue(new Error('disk'));
    await signIn(ACCOUNT_A);

    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await draftKeys()).not.toEqual([]);
  });

  test('another account cannot read a draft left by the previous account', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    AsyncStorage.removeMany = jest
      .fn()
      .mockImplementationOnce(realRemoveMany)
      .mockRejectedValueOnce(new Error('disk'));
    await clearSession();
    AsyncStorage.removeMany = realRemoveMany;

    await signIn(ACCOUNT_B);

    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await allStoredText()).not.toContain('Leftover-secret-note');
  });

  test('once the cleanup succeeds, no leftover draft remains for anyone', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    AsyncStorage.removeMany = jest
      .fn()
      .mockImplementationOnce(realRemoveMany)
      .mockRejectedValueOnce(new Error('disk'));
    await clearSession();
    AsyncStorage.removeMany = realRemoveMany;

    await signIn(ACCOUNT_B);
    expect(await loadCandidateWizardDraft()).toBeNull();

    expect(await draftKeys()).toEqual([]);
    expect(await allStoredText()).not.toContain('Leftover-secret-note');
  });

  test('a normal sign-out leaves no draft and reports both removals', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    await clearCandidateWizardDraft();

    await expect(clearSession()).resolves.toEqual({
      credentialsRemoved: true,
      draftsRemoved: true,
    });
    expect(await draftKeys()).toEqual([]);
  });

  // Session expiry or a 401 is not a sign-out by the user: the same account
  // keeps its encrypted draft and can continue after signing in again.
  test('a session that ended keeps the draft for the same account after re-authentication', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);

    await expect(endSession()).resolves.toEqual({credentialsRemoved: true, draftsRemoved: true});
    expect(await draftKeys()).toHaveLength(1);

    await signIn(ACCOUNT_A);
    expect(await loadCandidateWizardDraft()).toEqual(DRAFT);
  });

  test('a session that ended never shows the draft to another account', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    await endSession();

    await signIn(ACCOUNT_B);
    expect(await loadCandidateWizardDraft()).toBeNull();
  });

  test('an explicit sign-out deletes the draft even after a session that ended', async () => {
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft(DRAFT);
    await endSession();

    await signIn(ACCOUNT_A);
    await clearSession();

    expect(await draftKeys()).toEqual([]);
  });
});
