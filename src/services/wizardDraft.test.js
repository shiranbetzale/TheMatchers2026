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

import {
  WIZARD_DRAFT_TTL_MS,
  clearAllCandidateWizardDrafts,
  clearCandidateWizardDraft,
  loadCandidateWizardDraft,
  purgeExpiredCandidateWizardDrafts,
  saveCandidateWizardDraft,
} from './wizardDraft';
import {clearSession, saveSession, isSessionValid} from './session';
import {resetSessionCache} from './sessionStore';
import {resetDraftKeyCache} from './draftCrypto';

const INSTALL_MARKER = 'secureStoreInstalled';
// Keys the app stores, ignoring the install marker, which is not a credential.
const storedKeys = async () =>
  (await AsyncStorage.getAllKeys()).filter(key => key !== INSTALL_MARKER);

const NOW = 1_700_000_000_000;
const ACCOUNT_A = 'candidate-0501234567';
const ACCOUNT_B = 'candidate-0509999999';
const SECRET_FIELD = 'Ruchama-secret-note';
const draftValues = {fullName: 'שרה כהן', phone: '0503333333', importantInfo: SECRET_FIELD};

const allStoredText = async () => {
  const keys = await storedKeys();
  const values = await AsyncStorage.getMany(keys);
  return {keys, text: JSON.stringify(values)};
};

const signIn = async userId => {
  resetSessionCache();
  await saveSession({token: 'test-token', user: {role: 'user', id: userId, phone: userId.replace('candidate-', '')}});
};

let clock = NOW;

beforeEach(async () => {
  clock = NOW;
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  Keychain.__reset();
  resetDraftKeyCache();
  resetSessionCache();
  await AsyncStorage.clear();
  await signIn(ACCOUNT_A);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('encrypted draft storage', () => {
  test('round-trips a draft for the signed-in account', async () => {
    await saveCandidateWizardDraft(draftValues);

    expect(await loadCandidateWizardDraft()).toEqual(draftValues);
  });

  test('stores ciphertext only: no field value, account id or phone is readable', async () => {
    await saveCandidateWizardDraft(draftValues);

    const {keys, text} = await allStoredText();
    expect(keys).toHaveLength(1);
    expect(text).not.toMatch(/Ruchama|שרה|0503333333|candidate-0501234567|0501234567/);
    expect(keys[0]).not.toMatch(/0501234567|candidate/);
  });

  test('the key is generated once and kept only in the secure store', async () => {
    await saveCandidateWizardDraft(draftValues);
    await loadCandidateWizardDraft();

    const keyEntries = [...Keychain.__store.keys()].filter(service => service.includes('draftKey'));
    expect(keyEntries).toEqual(['thematchers.qa.draftKey']);
    const {text} = await allStoredText();
    expect(text).not.toContain(Keychain.__store.get('thematchers.qa.draftKey').password);
  });

  test('a save replaces the previous draft, so no field of an earlier candidate remains', async () => {
    await saveCandidateWizardDraft({fullName: 'first', importantInfo: 'old-note'});
    await saveCandidateWizardDraft({fullName: 'second'});

    expect(await loadCandidateWizardDraft()).toEqual({fullName: 'second'});
  });

  test('drafts of different profiles are kept apart', async () => {
    await saveCandidateWizardDraft({fullName: 'new one'});
    await saveCandidateWizardDraft({fullName: 'existing'}, 'profile-42');

    expect(await loadCandidateWizardDraft()).toEqual({fullName: 'new one'});
    expect(await loadCandidateWizardDraft('profile-42')).toEqual({fullName: 'existing'});
  });

  test('returns null when nothing is saved, and for a signed-out device', async () => {
    expect(await loadCandidateWizardDraft()).toBeNull();

    await clearSession();
    await saveCandidateWizardDraft(draftValues);
    expect(await storedKeys()).toEqual([]);
    expect(await loadCandidateWizardDraft()).toBeNull();
  });
});

describe('account isolation', () => {
  test('another account cannot read the draft', async () => {
    await saveCandidateWizardDraft(draftValues);

    await signIn(ACCOUNT_B);

    expect(await loadCandidateWizardDraft()).toBeNull();
  });

  test('a ciphertext copied under another account key does not decrypt', async () => {
    await saveCandidateWizardDraft(draftValues);
    const {keys} = await allStoredText();
    const ownEntry = await AsyncStorage.getItem(keys[0]);

    await signIn(ACCOUNT_B);
    // Copy A's ciphertext into B's slot, under B's owner label.
    await saveCandidateWizardDraft({fullName: 'b-draft'});
    const bKey = (await allStoredText()).keys.find(key => key !== keys[0]);
    await AsyncStorage.setItem(bKey, ownEntry);

    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await AsyncStorage.getItem(bKey)).toBeNull();
  });

  test('a ciphertext moved to another profile scope does not decrypt', async () => {
    await saveCandidateWizardDraft(draftValues);
    const {keys} = await allStoredText();
    const entry = await AsyncStorage.getItem(keys[0]);
    const moved = keys[0].replace(/:new$/, ':profile-42');
    await AsyncStorage.setItem(moved, entry);

    expect(await loadCandidateWizardDraft('profile-42')).toBeNull();
  });

  test('clearing a draft removes only the signed-in account draft', async () => {
    await saveCandidateWizardDraft(draftValues);
    await signIn(ACCOUNT_B);
    await saveCandidateWizardDraft({fullName: 'b'});

    await signIn(ACCOUNT_A);
    await clearCandidateWizardDraft();

    expect(await loadCandidateWizardDraft()).toBeNull();
    await signIn(ACCOUNT_B);
    expect(await loadCandidateWizardDraft()).toEqual({fullName: 'b'});
  });
});

describe('tamper detection', () => {
  test('a draft whose saved-at time was changed is discarded', async () => {
    await saveCandidateWizardDraft(draftValues);
    const {keys} = await allStoredText();
    const envelope = JSON.parse(await AsyncStorage.getItem(keys[0]));
    envelope.s = envelope.s + 1000;
    await AsyncStorage.setItem(keys[0], JSON.stringify(envelope));

    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await AsyncStorage.getItem(keys[0])).toBeNull();
  });

  test('a draft whose ciphertext was altered is discarded', async () => {
    await saveCandidateWizardDraft(draftValues);
    const {keys} = await allStoredText();
    const envelope = JSON.parse(await AsyncStorage.getItem(keys[0]));
    envelope.c = `${envelope.c.slice(0, -2)}00`;
    await AsyncStorage.setItem(keys[0], JSON.stringify(envelope));

    expect(await loadCandidateWizardDraft()).toBeNull();
  });

  test('an unreadable entry is removed', async () => {
    await saveCandidateWizardDraft(draftValues);
    const {keys} = await allStoredText();
    await AsyncStorage.setItem(keys[0], 'not json');

    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await AsyncStorage.getItem(keys[0])).toBeNull();
  });
});

describe('expiration', () => {
  test('a draft is kept inside the retention period and expires after it', async () => {
    await saveCandidateWizardDraft(draftValues);

    clock = NOW + WIZARD_DRAFT_TTL_MS - 1000;
    expect(await loadCandidateWizardDraft()).toEqual(draftValues);

    clock = NOW + WIZARD_DRAFT_TTL_MS + 1000;
    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await storedKeys()).toEqual([]);
  });

  test('the retention period is 7 days from the last save, not from the first', async () => {
    await saveCandidateWizardDraft(draftValues);
    clock = NOW + WIZARD_DRAFT_TTL_MS - 1000;
    // The session is renewed at the same moment, as a fresh sign-in would do;
    // otherwise the session itself would be the limit, not the draft retention.
    await signIn(ACCOUNT_A);
    await saveCandidateWizardDraft({fullName: 'refreshed'});

    clock = NOW + WIZARD_DRAFT_TTL_MS + 60_000;
    await signIn(ACCOUNT_A);
    expect(await loadCandidateWizardDraft()).toEqual({fullName: 'refreshed'});
  });

  test('the sweep removes expired drafts of every account', async () => {
    await saveCandidateWizardDraft(draftValues);
    await signIn(ACCOUNT_B);
    await saveCandidateWizardDraft({fullName: 'b'});

    clock = NOW + WIZARD_DRAFT_TTL_MS + 1000;
    await purgeExpiredCandidateWizardDrafts();

    expect(await storedKeys()).toEqual([]);
  });

  test('the retention period is documented as 7 days', () => {
    expect(WIZARD_DRAFT_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });
});

describe('clearing', () => {
  test('clearAllCandidateWizardDrafts removes every draft on the device', async () => {
    await saveCandidateWizardDraft(draftValues);
    await saveCandidateWizardDraft({fullName: 'x'}, 'profile-7');
    await AsyncStorage.setItem('candidateWizardDraft:legacy-user', '{"fullName":"old"}');

    await clearAllCandidateWizardDrafts();

    expect(await storedKeys()).toEqual([]);
  });

  test('a save fails loudly, and writes nothing in plaintext, when the secure store refuses the key', async () => {
    Keychain.__state.failAllSets = true;
    resetDraftKeyCache();

    await expect(saveCandidateWizardDraft(draftValues)).rejects.toThrow(
      'secure_storage_unavailable',
    );

    expect(await storedKeys()).toEqual([]);
    expect(await loadCandidateWizardDraft()).toBeNull();
  });
});

describe('migration of plaintext drafts', () => {
  const initialize = async () => {
    resetSessionCache();
    await isSessionValid();
    expect((await storedKeys()).filter(key => key.startsWith('candidateWizardDraft:'))).toEqual([]);
  };

  test('deletes plaintext without an authenticated owner at startup', async () => {
    await clearSession();
    await AsyncStorage.setItem('candidateWizardDraft:' + ACCOUNT_A, JSON.stringify(draftValues));
    await initialize();
    expect(await storedKeys()).toEqual([]);
  });

  test('removes all plaintext when encryption fails during startup', async () => {
    await AsyncStorage.setItem('candidateWizardDraft:' + ACCOUNT_A, JSON.stringify(draftValues));
    await AsyncStorage.setItem('candidateWizardDraft:' + ACCOUNT_B, JSON.stringify(draftValues));
    Keychain.__state.failAllSets = true;
    await initialize();
    expect(await storedKeys()).toEqual([]);
  });

  test('moves the signed-in account plaintext draft into the encrypted store', async () => {
    await AsyncStorage.setItem(`candidateWizardDraft:${ACCOUNT_A}`, JSON.stringify(draftValues));

    await initialize();
    expect(await loadCandidateWizardDraft()).toEqual(draftValues);

    const {keys, text} = await allStoredText();
    expect(keys.every(key => key.startsWith('secureDraft:v1:qa:'))).toBe(true);
    expect(text).not.toMatch(/Ruchama|0503333333/);
  });

  test('deletes plaintext drafts of other accounts without moving them', async () => {
    await AsyncStorage.setItem(`candidateWizardDraft:${ACCOUNT_B}`, JSON.stringify({fullName: 'b'}));

    await initialize();
    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await storedKeys()).toEqual([]);
  });

  test('a corrupt plaintext draft is removed and not migrated', async () => {
    await AsyncStorage.setItem(`candidateWizardDraft:${ACCOUNT_A}`, '{broken');

    await initialize();
    expect(await loadCandidateWizardDraft()).toBeNull();
    expect(await storedKeys()).toEqual([]);
  });
});

test('migration retries failed batch removal and preserves newer encrypted data', async () => {
  await saveCandidateWizardDraft(draftValues);
  const legacyKey = 'candidateWizardDraft:' + ACCOUNT_A;
  await AsyncStorage.setItem(legacyKey, JSON.stringify({fullName: 'previous'}));
  jest.spyOn(AsyncStorage, 'removeMany').mockRejectedValueOnce(new Error('temporary'));
  resetSessionCache();
  expect(await isSessionValid()).toBe(true);
  expect(await AsyncStorage.getItem(legacyKey)).toBeNull();
  expect(await loadCandidateWizardDraft()).toEqual(draftValues);
});
