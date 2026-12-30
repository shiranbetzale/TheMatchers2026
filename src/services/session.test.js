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
  clearSession,
  getSessionRole,
  getSessionUser,
  hasAcceptedCommitment,
  isSessionValid,
  saveCommitmentAccepted,
  saveSession,
  subscribeSessionChanges,
} from './session';
import {loadAuthToken} from './api.authToken';
import {resetSessionCache} from './sessionStore';
import {resetDraftKeyCache} from './draftCrypto';

const INSTALL_MARKER = 'secureStoreInstalled';
// Keys the app stores, ignoring the install marker, which is not a credential.
const storedKeys = async () =>
  (await AsyncStorage.getAllKeys()).filter(key => key !== INSTALL_MARKER);

const NOW = 1_700_000_000_000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_SERVICE = 'thematchers.qa.session';

// The plaintext keys that earlier app versions wrote to AsyncStorage.
const LEGACY_VALUES = {
  authToken: 'legacy-token',
  sessionExpiresAt: String(NOW + THIRTY_DAYS_MS),
  sessionRole: 'matchmaker',
  sessionPhone: '0501234567',
  sessionName: 'Shiran',
  sessionEmail: 'shiran@example.com',
  sessionUserId: 'user-1',
  candidateCommitmentAcceptedAt: String(NOW),
};

const readStoredSession = async () => {
  const entry = Keychain.__store.get(SESSION_SERVICE);
  return entry ? JSON.parse(entry.password) : null;
};

const everyAsyncStorageValue = async () => {
  const keys = await storedKeys();
  const values = await AsyncStorage.getMany(keys);
  return Object.values(values).join(' ');
};

beforeEach(async () => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  Keychain.__reset();
  resetSessionCache();
  resetDraftKeyCache();
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('session storage', () => {
  test('saves the session with the server-issued expiration', async () => {
    const serverExpiry = NOW + 7 * 24 * 60 * 60 * 1000;
    await saveSession({token: 'test-token', expiresAt: serverExpiry, user: {role: 'matchmaker', id: 'user-1', phone: '0501234567', fullName: 'Shiran', email: 'shiran@example.com'}});

    const stored = await readStoredSession();
    expect(stored).toMatchObject({
      expiresAt: serverExpiry,
      role: 'matchmaker',
      userId: 'user-1',
      phone: '0501234567',
      name: 'Shiran',
      email: 'shiran@example.com',
    });
  });

  test('no session detail or token is ever written to AsyncStorage', async () => {
    await saveSession({token: 'secret-api-token', user: {role: 'user', id: 'candidate-0501234567', phone: '0501234567', fullName: 'Dana'}});

    const everything = await everyAsyncStorageValue();
    expect(everything).not.toMatch(/0501234567|Dana|secret-api-token/);
    expect(await storedKeys()).toEqual([]);
  });

  test('the session is stored under an environment-specific service name', async () => {
    await saveSession({token: 'test-token', user: {role: 'admin', id: 'a1'}});

    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(true);
    expect(Keychain.__store.has('thematchers.prod.session')).toBe(false);
  });

  test('an expired session is cleared and reported as invalid', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1', phone: '0501234567'}});
    jest.spyOn(Date, 'now').mockReturnValue(NOW + THIRTY_DAYS_MS + 1);
    resetSessionCache();

    expect(await isSessionValid()).toBe(false);
    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
  });

  test('returns a null role and user when there is no valid session', async () => {
    expect(await getSessionRole()).toBeNull();
    expect(await getSessionUser()).toBeNull();
  });

  test('returns only supported roles', async () => {
    await saveSession({token: 'test-token', user: {role: 'admin', id: 'a1'}});
    expect(await getSessionRole()).toBe('admin');

    const stored = await readStoredSession();
    stored.role = 'superuser';
    Keychain.__store.set(SESSION_SERVICE, {username: 'session', password: JSON.stringify(stored)});
    resetSessionCache();

    expect(await getSessionRole()).toBeNull();
  });

  test('notifies subscribers when the session changes and supports unsubscribe', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeSessionChanges(listener);

    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    await clearSession();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('sign out', () => {
  test('removes the session, the token, legacy keys and every saved draft', async () => {
    await AsyncStorage.setItem('candidateWizardDraft:account-1', '{"fullName":"old"}');
    await AsyncStorage.setItem('secureDraft:v1:qa:abc:new', '{"v":1}');
    await saveSession({token: 'secret-api-token', user: {role: 'user', id: 'candidate-0501234567', phone: '0501234567'}});

    await clearSession();

    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
    expect(await loadAuthToken()).toBeNull();
    expect(await getSessionRole()).toBeNull();
    expect(await storedKeys()).toEqual([]);
  });

  test('a signed-out device keeps no credential anywhere', async () => {
    await saveSession({token: 'secret-api-token', user: {role: 'user', id: 'candidate-1', phone: '0501234567'}});
    await clearSession();

    const everything = JSON.stringify([...Keychain.__store.values()]);
    expect(everything).not.toMatch(/secret-api-token|0501234567/);
  });
});

describe('an unreadable secure store', () => {
  test('is not cached as signed out: the session is read again once the store recovers', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    resetSessionCache();
    jest.spyOn(Keychain, 'getGenericPassword').mockRejectedValueOnce(new Error('locked'));

    expect(await getSessionRole()).toBeNull();
    expect(await getSessionRole()).toBe('user');
  });

  test('a token write is refused rather than overwriting an unreadable session', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    const before = Keychain.__store.get(SESSION_SERVICE).password;
    resetSessionCache();
    jest.spyOn(Keychain, 'getGenericPassword').mockRejectedValueOnce(new Error('locked'));

    await expect(saveSession({token: 'new-token', user: {role: 'admin', id: 'new-user'}})).rejects.toThrow('locked');

    expect(Keychain.__store.get(SESSION_SERVICE).password).toBe(before);
  });
});

describe('reinstall', () => {
  test('a session left in the secure store by an earlier install is removed', async () => {
    // Keychain items survive an uninstall, AsyncStorage does not: no marker.
    Keychain.__store.set(SESSION_SERVICE, {
      username: 'session',
      password: JSON.stringify({token: 'old-install-token', expiresAt: NOW + THIRTY_DAYS_MS, role: 'user', userId: 'candidate-1'}),
    });

    expect(await getSessionRole()).toBeNull();
    expect(await loadAuthToken()).toBeNull();
    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
  });

  test('a session saved after the marker exists survives a restart', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    resetSessionCache();

    expect(await getSessionRole()).toBe('user');
  });
});

describe('migration of plaintext session values', () => {
  const seedLegacy = async () => {
    await Promise.all(
      Object.entries(LEGACY_VALUES).map(([key, value]) => AsyncStorage.setItem(key, value)),
    );
  };

  test('moves the legacy session into the secure store and deletes the plaintext', async () => {
    await seedLegacy();

    expect(await getSessionRole()).toBe('matchmaker');
    expect(await loadAuthToken()).toBe('legacy-token');
    expect(await getSessionUser()).toMatchObject({id: 'user-1', phone: '0501234567'});

    const stored = await readStoredSession();
    expect(stored).toMatchObject({token: 'legacy-token', role: 'matchmaker', userId: 'user-1'});
    expect(await storedKeys()).toEqual([]);
  });

  test('a failed secure write still removes the plaintext and signs the user out', async () => {
    await seedLegacy();
    Keychain.__state.failAllSets = true;

    expect(await getSessionRole()).toBeNull();
    expect(await loadAuthToken()).toBeNull();
    expect(await storedKeys()).toEqual([]);
    expect(Keychain.__store.has(SESSION_SERVICE)).toBe(false);
  });

  test('a legacy session that is already expired is removed, not migrated', async () => {
    await seedLegacy();
    await AsyncStorage.setItem('sessionExpiresAt', String(NOW - 1));
    resetSessionCache();

    expect(await getSessionRole()).toBeNull();
    expect(await storedKeys()).toEqual([]);
  });

  test('keeps the commitment acceptance and the token across the migration', async () => {
    await seedLegacy();

    expect(await hasAcceptedCommitment()).toBe(true);
    expect(await loadAuthToken()).toBe('legacy-token');
  });
});

describe('candidate commitment acceptance', () => {
  test('is remembered after it is accepted, until the next login', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    await saveCommitmentAccepted();
    expect(await hasAcceptedCommitment()).toBe(true);

    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    expect(await hasAcceptedCommitment()).toBe(false);
  });

  test('is cleared on sign out', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    await saveCommitmentAccepted();

    await clearSession();

    expect(await hasAcceptedCommitment()).toBe(false);
  });
});

describe('atomic login', () => {
  test('publishes one complete verified record and never notifies for a failed write', async () => {
    const listener = jest.fn(() => Keychain.__store.get(SESSION_SERVICE)?.password);
    const unsubscribe = subscribeSessionChanges(listener);
    Keychain.setGenericPassword.mockClear();
    try {
      await saveSession({token: 'first', user: {role: 'user', id: 'one'}});
      expect(Keychain.setGenericPassword).toHaveBeenCalledTimes(1);
      expect(JSON.parse(listener.mock.results[0].value)).toMatchObject({
        token: 'first', userId: 'one', role: 'user',
      });
      Keychain.__state.failNextSet = true;
      await expect(saveSession({token: 'second', user: {role: 'admin', id: 'two'}})).rejects.toThrow();
      expect(listener).toHaveBeenCalledTimes(1);
      resetSessionCache();
      expect(await getSessionUser()).toMatchObject({id: 'one', role: 'user'});
      expect(await loadAuthToken()).toBe('first');
    } finally {
      unsubscribe();
    }
  });

  test.each([
    {token: '', user: {role: 'user', id: 'one'}},
    {token: 'token', user: {role: 'user'}},
    {token: 'token', user: {role: 'other', id: 'one'}},
  ])('refuses incomplete credentials before writing', async credentials => {
    await expect(saveSession(credentials)).rejects.toThrow('invalid_session');
    expect(await readStoredSession()).toBeNull();
  });

  test('does not restore a token-only record', async () => {
    await AsyncStorage.setItem(INSTALL_MARKER, '1');
    Keychain.__store.set(SESSION_SERVICE, {
      password: JSON.stringify({token: 'partial', expiresAt: NOW + THIRTY_DAYS_MS}),
    });
    expect(await loadAuthToken()).toBeNull();
    expect(await isSessionValid()).toBe(false);
    expect(await readStoredSession()).toBeNull();
  });
});
